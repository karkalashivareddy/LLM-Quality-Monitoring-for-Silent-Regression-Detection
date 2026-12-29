package com.klef.llmq.backend.provider;

import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
public class MockProvider implements LLMProvider {
    private boolean degraded = false;
    private final Random rng = new Random();

    @Override
    public String getName() { return "mock"; }

    @Override
    public String getModel() { return "mock-model"; }

    @Override
    public Map<String, Object> getDefaultParameters() {
        return Map.of("temperature", 0.7, "max_tokens", 1000);
    }

    public void setDegraded(boolean degraded) { this.degraded = degraded; }
    public boolean isDegraded() { return degraded; }

    @Override
    public LLMResponse complete(LLMRequest request) {
        String content;
        boolean requestDegraded = request != null
                && request.getParameters() != null
                && Boolean.TRUE.equals(request.getParameters().get("mockDegraded"));
        if (degraded || requestDegraded) {
            content = "I don't know the answer to that question. Let me think... Actually, I'm not sure.";
        } else {
            content = "The answer is 42. This is a deterministic response from the mock provider.";
        }

        int promptTokens = request.getPrompt() != null ? request.getPrompt().length() / 4 : 10;
        int completionTokens = content.length() / 4;
        long latencyMs = 50 + ThreadLocalRandom.current().nextInt(100);

        return new LLMResponse(content, promptTokens, completionTokens, latencyMs, "stop", Map.of());
    }
}
