package com.klef.llmq.backend.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.crypto.SSRFGuard;
import io.netty.resolver.AddressResolver;
import io.netty.resolver.AddressResolverGroup;
import io.netty.resolver.DefaultAddressResolverGroup;
import io.netty.util.concurrent.EventExecutor;
import io.netty.util.concurrent.Future;
import io.netty.util.concurrent.Promise;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import reactor.netty.http.client.HttpClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.net.InetSocketAddress;
import java.net.SocketAddress;
import java.util.*;
import java.util.concurrent.TimeoutException;

public class OpenAICompatibleProvider implements LLMProvider {
    private final WebClient webClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String baseUrl;
    private final String model;

    public OpenAICompatibleProvider(String apiKey, String baseUrl, String model, SSRFGuard ssrfGuard) {
        this(apiKey, baseUrl, model, java.util.Objects.requireNonNull(ssrfGuard, "ssrfGuard"), false);
    }

    private OpenAICompatibleProvider(String apiKey, String baseUrl, String model, SSRFGuard ssrfGuard,
                                     boolean testWithoutResolver) {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl != null ? baseUrl : "https://api.openai.com/v1";
        this.model = model;
        this.objectMapper = new ObjectMapper();
        HttpClient client = HttpClient.create().followRedirect(false).responseTimeout(Duration.ofSeconds(30));
        if (!testWithoutResolver) client = client.resolver(new ValidatedAddressResolverGroup(ssrfGuard));
        this.webClient = WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(client))
                .baseUrl(this.baseUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    /** Local HTTP fixture helper. Production constructors always require connection-time SSRF validation. */
    static OpenAICompatibleProvider forTest(String apiKey, String baseUrl, String model) {
        return new OpenAICompatibleProvider(apiKey, baseUrl, model, null, true);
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
        long startedAtNanos = System.nanoTime();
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

            long latencyMs = Math.max(0, Duration.ofNanos(System.nanoTime() - startedAtNanos).toMillis());
            return new LLMResponse(content, promptTokens, completionTokens, latencyMs, finishReason, Map.of());
        } catch (WebClientResponseException e) {
            // Provider error bodies are untrusted and may echo prompts or credentials.
            throw new ProviderException("Provider returned HTTP " + e.getStatusCode().value());
        } catch (Exception e) {
            throw new ProviderException("Provider request failed", e);
        }
    }

    public static class ProviderException extends RuntimeException {
        public ProviderException(String message) { super(message); }
        public ProviderException(String message, Throwable cause) { super(message, cause); }
    }

    /** Validates the DNS answer returned to Reactor Netty immediately before it opens the socket. */
    static final class ValidatedAddressResolverGroup extends AddressResolverGroup<InetSocketAddress> {
        private final SSRFGuard guard;
        ValidatedAddressResolverGroup(SSRFGuard guard) { this.guard = guard; }
        AddressResolver<InetSocketAddress> createResolver(EventExecutor executor) { return newResolver(executor); }

        @Override
        protected AddressResolver<InetSocketAddress> newResolver(EventExecutor executor) {
            AddressResolver<InetSocketAddress> delegate = DefaultAddressResolverGroup.INSTANCE.getResolver(executor);
            return new AddressResolver<>() {
                @Override public boolean isSupported(SocketAddress address) { return delegate.isSupported(address); }
                @Override public boolean isResolved(SocketAddress address) { return delegate.isResolved(address); }
                @Override public Future<InetSocketAddress> resolve(SocketAddress address) {
                    return resolve(address, executor.newPromise());
                }
                @Override public Future<InetSocketAddress> resolve(SocketAddress address, Promise<InetSocketAddress> promise) {
                    delegate.resolve(address).addListener(future -> {
                        if (!future.isSuccess()) { promise.tryFailure(future.cause()); return; }
                        try {
                            InetSocketAddress resolved = (InetSocketAddress) future.getNow();
                            guard.validateResolvedAddress(resolved.getAddress());
                            promise.trySuccess(resolved);
                        } catch (RuntimeException rejected) { promise.tryFailure(rejected); }
                    });
                    return promise;
                }
                @Override public Future<java.util.List<InetSocketAddress>> resolveAll(SocketAddress address) {
                    return resolveAll(address, executor.newPromise());
                }
                @Override public Future<java.util.List<InetSocketAddress>> resolveAll(
                        SocketAddress address, Promise<java.util.List<InetSocketAddress>> promise) {
                    delegate.resolveAll(address).addListener(future -> {
                        if (!future.isSuccess()) { promise.tryFailure(future.cause()); return; }
                        try {
                            @SuppressWarnings("unchecked") java.util.List<InetSocketAddress> resolved =
                                    (java.util.List<InetSocketAddress>) future.getNow();
                            for (InetSocketAddress candidate : resolved) guard.validateResolvedAddress(candidate.getAddress());
                            promise.trySuccess(resolved);
                        } catch (RuntimeException rejected) { promise.tryFailure(rejected); }
                    });
                    return promise;
                }
                @Override public void close() { /* the shared default resolver is owned by Netty */ }
            };
        }
    }
}
