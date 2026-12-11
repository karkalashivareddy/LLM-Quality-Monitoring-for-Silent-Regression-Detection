package com.klef.llmq.backend.judge;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.crypto.EncryptionService;
import com.klef.llmq.backend.crypto.SSRFGuard;
import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.MockProvider;
import com.klef.llmq.backend.provider.OpenAICompatibleProvider;
import com.klef.llmq.backend.service.ModelConfigService;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class JudgeService {
    private final ModelConfigService modelConfigService;
    private final EncryptionService encryptionService;
    private final SSRFGuard ssrfGuard;
    private final Map<String, LLMProvider> providerCache = new java.util.concurrent.ConcurrentHashMap<>();
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();
    private static final int DEFAULT_TIMEOUT_SECONDS = 30;
    private static final int MAX_RETRIES = 2;

    public JudgeService(ModelConfigService modelConfigService, EncryptionService encryptionService, SSRFGuard ssrfGuard) {
        this.modelConfigService = modelConfigService;
        this.encryptionService = encryptionService;
        this.ssrfGuard = ssrfGuard;
    }

    public Judge createJudge(String modelConfigId, String projectId) {
        ModelConfig config = modelConfigService.getByIdAndProjectId(modelConfigId, projectId);
        String cacheKey = config.getId();

        LLMProvider provider = providerCache.computeIfAbsent(cacheKey, k -> createProvider(config));
        return new StructuredJudge(provider);
    }

    public Judge createJudge(ModelConfig config) {
        String cacheKey = config.getId();
        LLMProvider provider = providerCache.computeIfAbsent(cacheKey, k -> createProvider(config));
        return new StructuredJudge(provider);
    }

    public Judge createMockJudge(double qualityBias) {
        MockJudge judge = new MockJudge();
        judge.setQualityBias(qualityBias);
        return judge;
    }

    public Judge createStructuredJudge(LLMProvider provider) {
        return new StructuredJudge(provider);
    }

    public Judge createLLMJudge(LLMProvider provider) {
        return new LLMJudge(provider);
    }

    public Judge createPairwiseJudge(LLMProvider provider) {
        return new PairwiseJudge(provider);
    }

    private LLMProvider createProvider(ModelConfig config) {
        String providerName = config.getProvider().toLowerCase();
        Map<String, Object> params = config.getParameters();

        if ("mock".equals(providerName)) {
            return new MockProvider();
        }

        String apiKey = encryptionService.decrypt(config.getEncryptedApiKey());
        String baseUrl = (String) params.getOrDefault("baseUrl", "https://api.openai.com/v1");
        ssrfGuard.validateUrl(baseUrl, false);
        String model = config.getModel();

        return new OpenAICompatibleProvider(apiKey, baseUrl, model);
    }

    public CalibrationFixture.CalibrationReport calibrate(Judge judge, List<CalibrationFixture.Fixture> fixtures) {
        List<CalibrationFixture.Point> points = new java.util.ArrayList<>();
        List<Double> humanScores = new java.util.ArrayList<>();
        List<Double> judgeScores = new java.util.ArrayList<>();

        for (CalibrationFixture.Fixture fixture : fixtures) {
            Judge.JudgeRequest request = new Judge.JudgeRequest(
                fixture.prompt(),
                fixture.actualOutput(),
                fixture.expectedOutput(),
                fixture.rubric(),
                fixture.criteria(),
                fixture.metadata()
            );

            try {
                Judge.JudgeResult result = judgeWithRetry(judge, request);
                points.add(new CalibrationFixture.Point(
                    fixture.id(),
                    fixture.humanScore(),
                    result.score(),
                    result.confidence()
                ));
                humanScores.add(fixture.humanScore());
                judgeScores.add(result.score());
            } catch (Exception e) {
            }
        }

        if (points.isEmpty()) {
            throw new IllegalStateException("No valid calibration points collected");
        }

        return computeMetrics(judge.getName(), points, humanScores, judgeScores);
    }

    public CompletableFuture<CalibrationFixture.CalibrationReport> calibrateAsync(Judge judge, List<CalibrationFixture.Fixture> fixtures) {
        return CompletableFuture.supplyAsync(() -> calibrate(judge, fixtures), executor);
    }

    public Judge.JudgeResult judgeItem(Judge.JudgeRequest request) {
        Judge judge = createMockJudge(0.0);
        return judgeWithRetry(judge, request);
    }

    public Judge.JudgeResult judgeItem(Judge judge, Judge.JudgeRequest request) {
        return judgeWithRetry(judge, request);
    }

    public CompletableFuture<Judge.JudgeResult> judgeItemAsync(Judge judge, Judge.JudgeRequest request) {
        return CompletableFuture.supplyAsync(() -> judgeWithRetry(judge, request), executor);
    }

    private Judge.JudgeResult judgeWithRetry(Judge judge, Judge.JudgeRequest request) {
        Exception lastException = null;
        for (int attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            try {
                return judge.judge(request);
            } catch (Exception e) {
                lastException = e;
                if (attempt < MAX_RETRIES) {
                    try {
                        Thread.sleep(100 * (attempt + 1));
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new JudgeExecutionException("Interrupted during retry", ie);
                    }
                }
            }
        }
        throw new JudgeExecutionException("Judge failed after " + (MAX_RETRIES + 1) + " attempts", lastException);
    }

    private CalibrationFixture.CalibrationReport computeMetrics(
            String judgeName,
            List<CalibrationFixture.Point> points,
            List<Double> humanScores,
            List<Double> judgeScores) {

        int n = points.size();
        double meanHuman = humanScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
        double meanJudge = judgeScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);

        double cov = 0.0, varHuman = 0.0, varJudge = 0.0;
        double mae = 0.0, rmse = 0.0;
        int correct = 0;

        for (int i = 0; i < n; i++) {
            double h = humanScores.get(i);
            double j = judgeScores.get(i);
            cov += (h - meanHuman) * (j - meanJudge);
            varHuman += (h - meanHuman) * (h - meanHuman);
            varJudge += (j - meanJudge) * (j - meanJudge);
            mae += Math.abs(h - j);
            rmse += (h - j) * (h - j);

            boolean humanPositive = h >= 0.5;
            boolean judgePositive = j >= 0.5;
            if (humanPositive == judgePositive) correct++;
        }

        double pearson = (varHuman > 0 && varJudge > 0) ? cov / Math.sqrt(varHuman * varJudge) : 0.0;

        List<Integer> humanRanks = rankTransform(humanScores);
        List<Integer> judgeRanks = rankTransform(judgeScores);
        double spearman = computeSpearman(humanRanks, judgeRanks);

        double accuracy = (double) correct / n;
        double cohensKappa = computeCohensKappa(humanScores, judgeScores);

        return new CalibrationFixture.CalibrationReport(
            pearson,
            spearman,
            accuracy,
            cohensKappa,
            n,
            mae / n,
            Math.sqrt(rmse / n),
            points,
            judgeName
        );
    }

    private List<Integer> rankTransform(List<Double> scores) {
        List<Double> sorted = new java.util.ArrayList<>(scores);
        sorted.sort(Double::compareTo);
        return scores.stream()
            .map(s -> sorted.indexOf(s) + 1)
            .collect(Collectors.toList());
    }

    private double computeSpearman(List<Integer> ranks1, List<Integer> ranks2) {
        int n = ranks1.size();
        double sumD2 = 0.0;
        for (int i = 0; i < n; i++) {
            double d = ranks1.get(i) - ranks2.get(i);
            sumD2 += d * d;
        }
        return 1.0 - (6.0 * sumD2) / (n * (n * n - 1));
    }

    private double computeCohensKappa(List<Double> humanScores, List<Double> judgeScores) {
        int n = humanScores.size();
        int[][] matrix = new int[2][2];

        for (int i = 0; i < n; i++) {
            int h = humanScores.get(i) >= 0.5 ? 1 : 0;
            int j = judgeScores.get(i) >= 0.5 ? 1 : 0;
            matrix[h][j]++;
        }

        double po = (matrix[0][0] + matrix[1][1]) / (double) n;

        double pYesHuman = (matrix[1][0] + matrix[1][1]) / (double) n;
        double pYesJudge = (matrix[0][1] + matrix[1][1]) / (double) n;
        double pNoHuman = 1 - pYesHuman;
        double pNoJudge = 1 - pYesJudge;

        double pe = pYesHuman * pYesJudge + pNoHuman * pNoJudge;

        if (1 - pe == 0) return 0.0;
        return (po - pe) / (1 - pe);
    }

    public void shutdown() {
        executor.shutdown();
        try {
            if (!executor.awaitTermination(5, TimeUnit.SECONDS)) {
                executor.shutdownNow();
            }
        } catch (InterruptedException e) {
            executor.shutdownNow();
            Thread.currentThread().interrupt();
        }
    }

    public static class JudgeExecutionException extends RuntimeException {
        public JudgeExecutionException(String message) { super(message); }
        public JudgeExecutionException(String message, Throwable cause) { super(message, cause); }
    }
}
