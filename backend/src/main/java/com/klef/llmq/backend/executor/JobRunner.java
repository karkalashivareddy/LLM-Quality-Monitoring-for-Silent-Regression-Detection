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
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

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
    private final ApplicationEventPublisher eventPublisher;

    private final Map<String, LLMProvider> providerCache = new ConcurrentHashMap<>();
    private final Map<String, JobContext> activeJobs = new ConcurrentHashMap<>();

    public JobRunner(@Value("${app.executor.pool-size:4}") int poolSize,
                     @Value("${app.executor.queue-size:100}") int queueSize,
                     EvalRunService runService,
                     RunItemRepository runItemRepository,
                     ModelConfigService modelConfigService,
                     MockProvider mockProvider,
                     EncryptionService encryptionService,
                     SSRFGuard ssrfGuard,
                     ApplicationEventPublisher eventPublisher) {
        this.runService = runService;
        this.runItemRepository = runItemRepository;
        this.modelConfigService = modelConfigService;
        this.mockProvider = mockProvider;
        this.encryptionService = encryptionService;
        this.ssrfGuard = ssrfGuard;
        this.eventPublisher = eventPublisher;

        ThreadFactory factory = r -> {
            Thread t = new Thread(r, "eval-worker-" + r.hashCode());
            t.setDaemon(true);
            return t;
        };
        this.executor = new ThreadPoolExecutor(poolSize, poolSize, 60L, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(queueSize), factory, new ThreadPoolExecutor.AbortPolicy());
    }

    @PostConstruct
    public void init() {
        providerCache.put("mock", mockProvider);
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

    public SseEmitter startRun(String projectId, String runId, String userId, List<RunItem> items) {
        JobContext context = new JobContext(runId, projectId, userId, items);
        activeJobs.put(runId, context);

        SseEmitter emitter = new SseEmitter(3600000L); // 1 hour timeout
        context.setEmitter(emitter);

        emitter.onCompletion(() -> activeJobs.remove(runId));
        emitter.onTimeout(() -> {
            context.cancel();
            activeJobs.remove(runId);
        });
        emitter.onError(e -> {
            log.error("SSE error for run {}", runId, e);
            activeJobs.remove(runId);
        });

        executor.submit(() -> executeRun(context));
        return emitter;
    }

    public void cancelRun(String runId) {
        JobContext context = activeJobs.get(runId);
        if (context != null) {
            context.cancel();
        }
    }

    private void executeRun(JobContext context) {
        String runId = context.runId();
        try {
            runService.startRun(runId, context.projectId(), context.items());
            emitProgress(context, "STARTED", 0, context.items().size(), 0);

            AtomicInteger completed = new AtomicInteger(0);
            AtomicInteger failed = new AtomicInteger(0);

            for (RunItem item : context.items()) {
                if (context.isCancelled()) {
                    emitProgress(context, "CANCELLED", completed.get(), context.items().size(), failed.get());
                    runService.failItem(runId, context.projectId(), item.getId(), "Run cancelled");
                    failed.incrementAndGet();
                    continue;
                }

                try {
                    RunItem savedItem = runItemRepository.findById(item.getId()).orElseThrow();
                    String modelConfigId = getModelConfigId(runId);
                    LLMProvider provider = getProvider(modelConfigId, context.projectId());

                    LLMRequest request = new LLMRequest(item.getInput(),
                            Map.of("temperature", 0.7, "max_tokens", 1000), 1000, 0.7);

                    LLMResponse response = withRetry(() -> provider.complete(request), 3);

                    runService.completeItem(runId, context.projectId(), item.getId(),
                            response.getContent(), response.getLatencyMs(), response.getCompletionTokens());

                    completed.incrementAndGet();
                    emitProgress(context, "PROCESSING", completed.get(), context.items().size(), failed.get());
                } catch (Exception e) {
                    log.error("Failed to process item {} in run {}", item.getId(), runId, e);
                    runService.failItem(runId, context.projectId(), item.getId(), e.getMessage());
                    failed.incrementAndGet();
                    emitProgress(context, "ERROR", completed.get(), context.items().size(), failed.get());
                }
            }

            if (!context.isCancelled()) {
                emitProgress(context, "COMPLETED", completed.get(), context.items().size(), failed.get());
            }
        } catch (Exception e) {
            log.error("Run {} failed", runId, e);
            emitProgress(context, "FAILED", 0, context.items().size(), context.items().size());
        }
    }

    private <T> T withRetry(Callable<T> task, int maxRetries) throws Exception {
        Exception lastException = null;
        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return task.call();
            } catch (ProviderException e) {
                lastException = e;
                if (attempt < maxRetries) {
                    long delay = (long) Math.pow(2, attempt) * 1000;
                    Thread.sleep(delay);
                }
            } catch (Exception e) {
                if (e instanceof InterruptedException) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
                throw e;
            }
        }
        throw new RuntimeException("Max retries exceeded", lastException);
    }

    private LLMProvider getProvider(String modelConfigId, String projectId) {
        return providerCache.computeIfAbsent(modelConfigId, id -> {
            var modelConfig = modelConfigService.getByIdAndProjectId(id, projectId);
            String apiKey = encryptionService.decrypt(modelConfig.getEncryptedApiKey());
            ssrfGuard.validateUrl("https://api.openai.com/v1", false);
            return new OpenAICompatibleProvider(apiKey, "https://api.openai.com/v1", modelConfig.getModel());
        });
    }

    private String getModelConfigId(String runId) {
        // This would be stored in the run or passed in context
        return "default-model-config";
    }

    private void emitProgress(JobContext context, String status, int completed, int total, int failed) {
        if (context.emitter() != null) {
            try {
                ProgressEvent event = new ProgressEvent(runId(), status, completed, total, failed, Instant.now());
                context.emitter().send(SseEmitter.event().name("progress").data(event));
            } catch (Exception e) {
                log.warn("Failed to send progress for run {}", context.runId(), e);
            }
        }
    }

    private String runId() {
        return "";
    }

    record ProgressEvent(String runId, String status, int completed, int total, int failed, Instant timestamp) {}

    static class JobContext {
        private final String runId;
        private final String projectId;
        private final String userId;
        private final List<RunItem> items;
        private SseEmitter emitter;
        private final AtomicBoolean cancelled = new AtomicBoolean(false);

        public JobContext(String runId, String projectId, String userId, List<RunItem> items) {
            this.runId = runId;
            this.projectId = projectId;
            this.userId = userId;
            this.items = items;
        }

        public String runId() { return runId; }
        public String projectId() { return projectId; }
        public String userId() { return userId; }
        public List<RunItem> items() { return items; }
        public void setEmitter(SseEmitter emitter) { this.emitter = emitter; }
        public SseEmitter emitter() { return emitter; }
        public boolean isCancelled() { return cancelled.get(); }
        public void cancel() { cancelled.set(true); }
    }

    @FunctionalInterface
    interface Callable<T> {
        T call() throws Exception;
    }
}