package com.klef.llmq.backend.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RateLimitFilterTest {
    @Test
    void ignoresUntrustedForwardingHeadersAndGroupsDynamicRunPaths() throws Exception {
        java.util.Map<String, Long> shared = new java.util.HashMap<>();
        RateLimitCounter counter = (key, start, expires) -> shared.merge(key, 1L, Long::sum);
        TestFilter filter = new TestFilter(counter);
        AtomicInteger passed = new AtomicInteger();
        FilterChain chain = (request, response) -> passed.incrementAndGet();

        MockHttpServletRequest first = request("/api/v1/projects/p1/runs/r1/execute", "203.0.113.12");
        first.addHeader("X-Forwarded-For", "198.51.100.1");
        MockHttpServletResponse firstResponse = new MockHttpServletResponse();
        filter.apply(first, firstResponse, chain);
        assertEquals(200, firstResponse.getStatus());

        MockHttpServletRequest second = request("/api/v1/projects/p2/runs/r2/execute", "203.0.113.12");
        second.addHeader("X-Forwarded-For", "198.51.100.2");
        MockHttpServletResponse secondResponse = new MockHttpServletResponse();
        filter.apply(second, secondResponse, chain);

        assertEquals(429, secondResponse.getStatus());
        assertEquals(1, passed.get());
        assertTrue(secondResponse.getContentAsString().contains("Too Many Requests"));
    }

    @Test
    void rejectsInvalidLimitConfiguration() {
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class,
                () -> new RateLimitFilter(1, 1, 0, 1, 1, 1000, "test-profile-route-throttle-hmac-key-with-at-least-thirty-two-bytes", (k,s,e) -> 1));
    }

    private static MockHttpServletRequest request(String path, String remoteAddress) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.setRemoteAddr(remoteAddress);
        return request;
    }

    private static final class TestFilter extends RateLimitFilter {
        TestFilter(RateLimitCounter counter) { super(1, 2, 1, 3, 4, 60_000,
                "test-profile-route-throttle-hmac-key-with-at-least-thirty-two-bytes", counter); }
        void apply(MockHttpServletRequest request, MockHttpServletResponse response, FilterChain chain) throws Exception {
            doFilterInternal(request, response, chain);
        }
    }
}
