package com.klef.llmq.backend.provider;

import static org.junit.jupiter.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import io.netty.util.concurrent.DefaultEventExecutor;

class OpenAICompatibleProviderTest {
    @Test
    void connectionResolverRejectsAResolvedPrivateAddress() throws Exception {
        DefaultEventExecutor executor = new DefaultEventExecutor();
        try {
            var resolver = new OpenAICompatibleProvider.ValidatedAddressResolverGroup(
                    new com.klef.llmq.backend.crypto.SSRFGuard()).createResolver(executor);
            var resolution = resolver.resolve(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), 443));
            resolution.awaitUninterruptibly();
            assertFalse(resolution.isSuccess());
            assertInstanceOf(com.klef.llmq.backend.crypto.SSRFGuard.SSRFException.class, resolution.cause());
        } finally {
            executor.shutdownGracefully().syncUninterruptibly();
        }
    }

    @Test
    void mapsCompletionRequestAndResponseThroughOpenAiCompatibleContract() throws Exception {
        AtomicInteger requests = new AtomicInteger();
        try (LocalServer local = new LocalServer(exchange -> {
            assertEquals("POST", exchange.getRequestMethod());
            assertEquals("Bearer test-key", exchange.getRequestHeaders().getFirst("Authorization"));
            assertTrue(exchange.getRequestHeaders().getFirst("Content-Type").contains("application/json"));
            String request = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            assertTrue(request.contains("\"model\":\"gpt-test\""));
            assertTrue(request.contains("\"content\":\"Say hello\""));
            assertTrue(request.contains("\"temperature\":0.2"));
            assertTrue(request.contains("\"max_tokens\":17"));
            requests.incrementAndGet();
            respond(exchange, 200, """
                    {"choices":[{"message":{"content":"Hello"},"finish_reason":"stop"}],
                     "usage":{"prompt_tokens":3,"completion_tokens":2}}
                    """);
        })) {
            OpenAICompatibleProvider provider = OpenAICompatibleProvider.forTest(
                    "test-key", local.baseUrl(), "gpt-test");
            LLMResponse response = provider.complete(new LLMRequest("Say hello", Map.of("temperature", 0.2, "max_tokens", 17), 17, 0.2));

            assertEquals("openai-compatible", provider.getName());
            assertEquals("gpt-test", provider.getModel());
            assertEquals(0.7, provider.getDefaultParameters().get("temperature"));
            assertEquals(1000, provider.getDefaultParameters().get("max_tokens"));
            assertEquals("Hello", response.getContent());
            assertEquals(3, response.getPromptTokens());
            assertEquals(2, response.getCompletionTokens());
            assertEquals("stop", response.getFinishReason());
            assertTrue(response.getLatencyMs() >= 0);
            assertTrue(response.getMetadata().isEmpty());
            assertEquals(1, requests.get());
        }
    }

    @Test
    void wrapsHttpFailuresAndDoesNotFollowRedirects() throws Exception {
        AtomicInteger redirectDestinationRequests = new AtomicInteger();
        try (LocalServer destination = new LocalServer(exchange -> {
            redirectDestinationRequests.incrementAndGet();
            respond(exchange, 200, "should not be reached");
        }); LocalServer source = new LocalServer(exchange -> {
            exchange.getResponseHeaders().add("Location", destination.baseUrl() + "/chat/completions");
            respond(exchange, 302, "redirect");
        })) {
            OpenAICompatibleProvider provider = OpenAICompatibleProvider.forTest("key", source.baseUrl(), "model");

            assertThrows(OpenAICompatibleProvider.ProviderException.class,
                    () -> provider.complete(new LLMRequest("prompt", Map.of(), 10, 0.0)));
            assertEquals(0, redirectDestinationRequests.get(), "provider must not follow a redirect to another host");
        }
    }

    @Test
    void recordsElapsedProviderLatency() throws Exception {
        try (LocalServer local = new LocalServer(exchange -> {
            try { Thread.sleep(35); }
            catch (InterruptedException interrupted) { Thread.currentThread().interrupt(); }
            respond(exchange, 200, """
                    {"choices":[{"message":{"content":"done"},"finish_reason":"stop"}],"usage":{}}
                    """);
        })) {
            OpenAICompatibleProvider provider = OpenAICompatibleProvider.forTest("key", local.baseUrl(), "model");
            LLMResponse response = provider.complete(new LLMRequest("prompt", Map.of(), 10, 0.0));
            assertTrue(response.getLatencyMs() >= 25, "latency must include the delayed HTTP response");
        }
    }

    @Test
    void doesNotExposeProviderErrorBody() throws Exception {
        try (LocalServer local = new LocalServer(exchange -> respond(exchange, 500, "echoed-secret-token"))) {
            OpenAICompatibleProvider provider = OpenAICompatibleProvider.forTest("key", local.baseUrl(), "model");
            OpenAICompatibleProvider.ProviderException failure = assertThrows(
                    OpenAICompatibleProvider.ProviderException.class,
                    () -> provider.complete(new LLMRequest("prompt", Map.of(), 10, 0.0)));

            assertTrue(failure.getMessage().contains("500"));
            assertFalse(failure.getMessage().contains("echoed-secret-token"));
            assertNull(failure.getCause());
        }
    }

    @Test
    void wrapsInvalidProviderJsonAsProviderException() throws Exception {
        try (LocalServer local = new LocalServer(exchange -> respond(exchange, 200, "not-json"))) {
            OpenAICompatibleProvider provider = OpenAICompatibleProvider.forTest("key", local.baseUrl(), "model");
            OpenAICompatibleProvider.ProviderException failure = assertThrows(
                    OpenAICompatibleProvider.ProviderException.class,
                    () -> provider.complete(new LLMRequest("prompt", Map.of(), 10, 0.0)));
            assertEquals("Provider request failed", failure.getMessage());
        }
    }

    private static void respond(com.sun.net.httpserver.HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (var output = exchange.getResponseBody()) {
            output.write(bytes);
        }
    }

    private static final class LocalServer implements AutoCloseable {
        private final HttpServer server;

        private LocalServer(com.sun.net.httpserver.HttpHandler handler) throws IOException {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/v1/chat/completions", handler);
            server.start();
        }

        private String baseUrl() {
            return "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";
        }

        @Override public void close() {
            server.stop(0);
        }
    }
}
