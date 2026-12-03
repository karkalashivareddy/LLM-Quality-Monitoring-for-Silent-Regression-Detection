package com.klef.llmq.backend.provider;

import java.util.Map;

public class LLMRequest {
    private final String prompt;
    private final Map<String, Object> parameters;
    private final int maxTokens;
    private final double temperature;

    public LLMRequest(String prompt, Map<String, Object> parameters, int maxTokens, double temperature) {
        this.prompt = prompt;
        this.parameters = parameters;
        this.maxTokens = maxTokens;
        this.temperature = temperature;
    }

    public String getPrompt() { return prompt; }
    public Map<String, Object> getParameters() { return parameters; }
    public int getMaxTokens() { return maxTokens; }
    public double getTemperature() { return temperature; }
}