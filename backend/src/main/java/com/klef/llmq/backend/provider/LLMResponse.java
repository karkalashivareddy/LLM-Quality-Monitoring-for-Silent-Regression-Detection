package com.klef.llmq.backend.provider;

import java.util.Map;

public class LLMResponse {
    private final String content;
    private final int promptTokens;
    private final int completionTokens;
    private final long latencyMs;
    private final String finishReason;
    private final Map<String, Object> metadata;

    public LLMResponse(String content, int promptTokens, int completionTokens, long latencyMs,
                       String finishReason, Map<String, Object> metadata) {
        this.content = content;
        this.promptTokens = promptTokens;
        this.completionTokens = completionTokens;
        this.latencyMs = latencyMs;
        this.finishReason = finishReason;
        this.metadata = metadata;
    }

    public String getContent() { return content; }
    public int getPromptTokens() { return promptTokens; }
    public int getCompletionTokens() { return completionTokens; }
    public long getLatencyMs() { return latencyMs; }
    public String getFinishReason() { return finishReason; }
    public Map<String, Object> getMetadata() { return metadata; }
}