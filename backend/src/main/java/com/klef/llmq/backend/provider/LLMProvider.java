package com.klef.llmq.backend.provider;

import java.util.Map;

public interface LLMProvider {
    String getName();
    String getModel();
    Map<String, Object> getDefaultParameters();
    LLMResponse complete(LLMRequest request);
}