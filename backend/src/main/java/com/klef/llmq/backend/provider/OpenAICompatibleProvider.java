package com.klef.llmq.backend.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import reactor.netty.http.client.HttpClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeoutException;

public class OpenAICompatibleProvider implements LLMProvider {
    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String baseUrl;
    private final String model;

    public OpenAICompatibleProvider(String apiKey, String baseUrl, String model) {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl != null ? baseUrl : "https://api.openai.com/v1";
        this.model = model;
        this.objectMapper = new ObjectMapper();
        HttpClient client = HttpClient.create().followRedirect(false).responseTimeout(Duration.ofSeconds(30));
        this.webClient = WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(client))
                .baseUrl(this.baseUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Override
    public String getName() { return "openai-compatible"; }

    @Override
    public String getModel() { return model; }

    @Override
    public Map<String, Object> getDefaultParameters() {
        return Map.of("temperature", 0.7, "max_tokens", 1000);
    }

    @Override
    public LLMResponse complete(LLMRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("messages", List.of(Map.of("role", "user", "content", request.getPrompt())));
        body.put("temperature", request.getParameters().getOrDefault("temperature", 0.7));
        body.put("max_tokens", request.getParameters().getOrDefault("max_tokens", 1000));

        try {
            String responseJson = webClient.post()
                    .uri("/chat/completions")
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(30))
                    .block();

            JsonNode root = objectMapper.readTree(responseJson);
            JsonNode choice = root.path("choices").get(0);
            String content = choice.path("message").path("content").asText("");
            int promptTokens = root.path("usage").path("prompt_tokens").asInt(0);
            int completionTokens = root.path("usage").path("completion_tokens").asInt(0);
            String finishReason = choice.path("finish_reason").asText("stop");

            return new LLMResponse(content, promptTokens, completionTokens, 0, finishReason, Map.of("raw", responseJson));
        } catch (WebClientResponseException e) {
            // Provider error bodies are untrusted and may echo prompts or credentials.
            throw new ProviderException("Provider returned HTTP " + e.getStatusCode().value());
        } catch (Exception e) {
            throw new ProviderException("Request failed: " + e.getMessage(), e);
        }
    }

    public static class ProviderException extends RuntimeException {
        public ProviderException(String message) { super(message); }
        public ProviderException(String message, Throwable cause) { super(message, cause); }
    }
}
