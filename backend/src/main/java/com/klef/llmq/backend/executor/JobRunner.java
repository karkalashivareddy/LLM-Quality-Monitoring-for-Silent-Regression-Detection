package com.klef.llmq.backend.executor;

import com.klef.llmq.backend.crypto.EncryptionService;
import com.klef.llmq.backend.crypto.SSRFGuard;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import com.klef.llmq.backend.provider.MockProvider;
import com.klef.llmq.backend.provider.OpenAICompatibleProvider;
import com.klef.llmq.backend.provider.OpenAICompatibleProvider.ProviderException;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.service.EvalRunService;
import com.klef.llmq.backend.service.ModelConfigService;
import com.klef.llmq.backend.service.TrendService;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class JobRunner {
    private static final Logger log = LoggerFactory.getLogger(JobRunner.class);

    private final ExecutorService executor;
    private final EvalRunService runService;
    private final RunItemRepository runItemRepository;
    private final ModelConfigService modelConfigService;
    private final MockProvider mockProvider;
    private final EncryptionService encryptionService;
    private final SSRFGuard ssrfGuard;
    private final TrendService trendService;

    private final Map<String, CachedProvider> providerCache = new ConcurrentHashMap<>();
    private final Map<String, JobContext> activeJobs = new ConcurrentHashMap<>();

    public JobRunner(@Value("${app.executor.pool-size:4}") int poolSize,
                     @Value("${app.executor.queue-size:100}") int queueSize,
                     EvalRunService runService,
                     RunItemRepository runItemRepository,
                     ModelConfigService modelConfigService,
                     MockProvider mockProvider,
                     EncryptionService encryptionService,
                     SSRFGuard ssrfGuard,
                     TrendService trendService) {
        this.runService = runService;
        this.runItemRepository = runItemRepository;
        this.modelConfigService = modelConfigService;
        this.mockProvider = mockProvider;
        this.encryptionService = encryptionService;
        this.ssrfGuard = ssrfGuard;
        this.trendService = trendService;

        ThreadFactory factory = r -> {
            Thread t = new Thread(r, "eval-worker");
            t.setDaemon(true);
            return t;
        };
        this.executor = new ThreadPoolExecutor(poolSize, poolSize, 60L, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(queueSize), factory, new ThreadPoolExecutor.AbortPolicy());
    }

    @PreDestroy
    public void shutdown() {
        executor.shutdown();
        try {
            if (!executor.awaitTermination(30, TimeUnit.SECONDS)) {
                executor.shutdownNow();
            }
        } catch (InterruptedException e) {
            executor.shutdownNow();
            Thread.currentThread().interrupt();
        }
    }

    public void startRun(String projectId, String runId, String userId, String modelConfigId, List<RunItem> items, String promptTemplate) {
        JobContext context = activeJobs.compute(runId, (id, existing) -> {
            if (existing == null) return new JobContext(runId, projectId, userId, modelConfigId, items, promptTemplate);
            if (!existing.started.get()) existing.configure(projectId, userId, modelConfigId, items, promptTemplate);
            return existing;
        });
        // only submit execution once
        if (context.started.compareAndSet(false, true)) {
            executor.submit(() -> executeRun(context));
        }
    }

    public SseEmitter attachProgressEmitter(String runId, EvalRun run) {
        SseEmitter emitter = new SseEmitter(3600000L);
        JobContext context = activeJobs.computeIfAbsent(runId, id -> new JobContext(runId, run != null ? run.getProjectId() : null, null,
                run != null ? run.getModelConfigId() : null, List.of(), null));
        context.addEmitter(emitter);
        emitter.onCompletion(() -> context.removeEmitter(emitter));
        emitter.onTimeout(() -> context.removeEmitter(emitter));
        emitter.onError(e -> context.removeEmitter(emitter));
        // replay current state if we have it
        ProgressEvent last = context.lastEvent;
        try {
            if (last != null) {
                emitter.send(SseEmitter.event().name("progress").data(last));
            } else if (run != null) {
                emitter.send(SseEmitter.event().name("progress").data(new ProgressEvent(runId, run.getStatus(),
                        run.getCompletedItems(), run.getTotalItems(), run.getFailedItems(), Instant.now())));
            }
        } catch (IOException ignored) {
            context.removeEmitter(emitter);
        }
        return emitter;
    }

    public void cancelRun(String runId) {
        JobContext context = activeJobs.get(runId);
        if (context != null) {
            context.cancelled.set(true);
        }
    }

    private void executeRun(JobContext context) {
        String runId = context.runId;
        try {
            emitProgress(context, "STARTED", 0, context.items.size(), 0);
            AtomicInteger completed = new AtomicInteger(0);
            AtomicInteger failed = new AtomicInteger(0);

            LLMProvider provider = resolveProvider(context.modelConfigId, context.projectId);

            for (RunItem item : context.items) {
                if (context.cancelled.get()) {
                    runService.failItem(runId, context.projectId, item.getId(), "Run cancelled");
                    failed.incrementAndGet();
                    emitProgress(context, "CANCELLED", completed.get(), context.items.size(), failed.get());
                    continue;
                }
                try {
                    Map<String, Object> parameters = modelParameters(context.modelConfigId, context.projectId);
                    double temperature = numericParameter(parameters, "temperature", 0.7);
                    int maxTokens = (int) numericParameter(parameters, "maxTokens", numericParameter(parameters, "max_tokens", 1000));
                    Map<String, Object> providerParameters = new java.util.HashMap<>();
                    providerParameters.put("temperature", temperature);
                    providerParameters.put("max_tokens", maxTokens);
                    LLMRequest request = new LLMRequest(renderPrompt(context.promptTemplate, item), providerParameters, maxTokens, temperature);
                    LLMResponse response = withRetry(() -> provider.complete(request), 2);
                    runService.completeItem(runId, context.projectId, item.getId(), response.getContent(),
                            response.getLatencyMs(), response.getPromptTokens(), response.getCompletionTokens());
                    completed.incrementAndGet();
                    emitProgress(context, "PROCESSING", completed.get(), context.items.size(), failed.get());
                } catch (Exception e) {
                    log.warn("Run item failed runId={} itemId={}: {}", runId, item.getId(), e.getClass().getSimpleName());
                    runService.failItem(runId, context.projectId, item.getId(), "Provider error");
                    failed.incrementAndGet();
                    emitProgress(context, "ERROR", completed.get(), context.items.size(), failed.get());
                }
            }

            if (!context.cancelled.get()) {
                emitProgress(context, "COMPLETED", completed.get(), context.items.size(), failed.get());
                try {
                    EvalRun finalRun = runService.getByIdAndProjectId(runId, context.projectId);
                    if ("COMPLETED".equals(finalRun.getStatus())) trendService.recordFromRun(runId, context.projectId);
                } catch (Exception trendError) {
                    log.warn("Could not record trend points for completed runId={} errorType={}", runId,
                            trendError.getClass().getSimpleName());
                }
            }
        } catch (Exception e) {
            log.error("Run failed runId={}", runId, e);
            try { runService.failRun(runId, context.projectId); }
            catch (Exception persistenceError) { log.error("Could not persist failed run runId={}", runId, persistenceError); }
            emitProgress(context, "FAILED", 0, context.items.size(), context.items.size());
        } finally {
            // keep context briefly for late subscribers? simple: remove
            activeJobs.remove(runId);
            context.completeEmitters();
        }
    }

    private LLMProvider resolveProvider(String modelConfigId, String projectId) {
        if (modelConfigId == null || modelConfigId.isBlank()) {
            throw new IllegalStateException("A model configuration is required for evaluation");
        }
        var modelConfig = modelConfigService.getByIdAndProjectId(modelConfigId, projectId);
        if (modelConfig.getProvider() != null && modelConfig.getProvider().equalsIgnoreCase("mock")) {
            return mockProvider;
        }
        Map<String, Object> parameters = modelConfig.getParameters() == null ? Map.of() : modelConfig.getParameters();
        String baseUrl = (String) parameters.getOrDefault("baseUrl", "https://api.openai.com/v1");
        ssrfGuard.validateUrl(baseUrl, false);
        String cacheKey = modelConfigId + ":" + projectId;
        CachedProvider cached = providerCache.compute(cacheKey, (key, existing) -> {
            if (existing != null && java.util.Objects.equals(existing.updatedAt(), modelConfig.getUpdatedAt())) return existing;
            String apiKey = encryptionService.decrypt(modelConfig.getEncryptedApiKey());
            if (apiKey == null || apiKey.isBlank()) {
                throw new IllegalStateException("Provider credential is missing; configure a credential or select Mock");
            }
            return new CachedProvider(modelConfig.getUpdatedAt(),
                    new OpenAICompatibleProvider(apiKey, baseUrl, modelConfig.getModel()));
        });
        return cached.provider();
    }

    private Map<String, Object> modelParameters(String modelConfigId, String projectId) {
        var model = modelConfigService.getByIdAndProjectId(modelConfigId, projectId);
        return model.getParameters() == null ? Map.of() : model.getParameters();
    }

    private double numericParameter(Map<String, Object> parameters, String name, double defaultValue) {
        Object value = parameters.get(name);
        if (value == null) return defaultValue;
        if (!(value instanceof Number number) || !Double.isFinite(number.doubleValue())) {
            throw new IllegalArgumentException("Invalid model parameter: " + name);
        }
        return number.doubleValue();
    }

    private String renderPrompt(String template, RunItem item) {
        if (template == null || template.isBlank()) throw new IllegalStateException("Prompt template is empty");
        String rendered = template
                .replace("{{input}}", nullToEmpty(item.getInput()))
                .replace("{{expected_output}}", nullToEmpty(item.getExpectedOutput()))
                .replace("{{rubric}}", nullToEmpty(item.getRubric()));
        if (rendered.matches("(?s).*\\{\\{[^{}]+}}.*")) {
            throw new IllegalArgumentException("Prompt template contains an unsupported or unresolved variable");
        }
        return rendered;
    }

    private String nullToEmpty(String value) { return value == null ? "" : value; }

    private <T> T withRetry(Callable<T> task, int maxRetries) throws Exception {
        Exception last = null;
        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return task.call();
            } catch (ProviderException e) {
                last = e;
                if (attempt < maxRetries) {
                    Thread.sleep((long) Math.pow(2, attempt) * 200L);
                }
            }
        }
        throw last != null ? last : new RuntimeException("Provider failed");
    }

    private void emitProgress(JobContext context, String status, int completed, int total, int failed) {
        ProgressEvent event = new ProgressEvent(context.runId, status, completed, total, failed, Instant.now());
        context.lastEvent = event;
        for (SseEmitter emitter : context.emitters.keySet()) {
            try {
                emitter.send(SseEmitter.event().name("progress").data(event));
            } catch (Exception e) {
                context.removeEmitter(emitter);
            }
        }
    }

    public record ProgressEvent(String runId, String status, int completed, int total, int failed, Instant timestamp) {}

    private record CachedProvider(Instant updatedAt, LLMProvider provider) {}

    static final class JobContext {
        final String runId;
        volatile String projectId;
        volatile String userId;
        volatile String modelConfigId;
        volatile List<RunItem> items;
        volatile String promptTemplate;
        final AtomicBoolean cancelled = new AtomicBoolean(false);
        final AtomicBoolean started = new AtomicBoolean(false);
        final Map<SseEmitter, Boolean> emitters = new ConcurrentHashMap<>();
        volatile ProgressEvent lastEvent;

        JobContext(String runId, String projectId, String userId, String modelConfigId, List<RunItem> items, String promptTemplate) {
            this.runId = runId;
            this.projectId = projectId;
            this.userId = userId;
            this.modelConfigId = modelConfigId;
            this.items = items;
            this.promptTemplate = promptTemplate;
        }

        synchronized void configure(String projectId, String userId, String modelConfigId, List<RunItem> items, String promptTemplate) {
            if (started.get()) return;
            this.projectId = projectId;
            this.userId = userId;
            this.modelConfigId = modelConfigId;
            this.items = items;
            this.promptTemplate = promptTemplate;
        }

        void addEmitter(SseEmitter emitter) { emitters.put(emitter, Boolean.TRUE); }
        void removeEmitter(SseEmitter emitter) { emitters.remove(emitter); }
        void completeEmitters() {
            for (SseEmitter emitter : emitters.keySet()) {
                try { emitter.complete(); } catch (Exception ignored) {}
            }
            emitters.clear();
        }
    }

    @FunctionalInterface
    interface Callable<T> { T call() throws Exception; }
}
