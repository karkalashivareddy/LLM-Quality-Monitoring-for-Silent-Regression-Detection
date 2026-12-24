package com.klef.llmq.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.MDC;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/** Process-local fixed-window limits with bounded, expiring route buckets.
 * Forwarded address headers are deliberately ignored; deployments behind a proxy
 * must enforce client identity at that trusted edge.
 */
public class RateLimitFilter extends OncePerRequestFilter {
    private static final int MAX_BUCKETS = 10_000;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;
    private final int loginMax;
    private final int authMax;
    private final int executeMax;
    private final int compareMax;
    private final int defaultMax;
    private final long windowMs;
    private long requestsSinceSweep;

    private static final class Bucket {
        private long windowStart;
        private int count;
        Bucket(long now) { windowStart = now; }
        synchronized int increment(long now, long windowMs) {
            if (now - windowStart >= windowMs || now < windowStart) {
                windowStart = now;
                count = 0;
            }
            return ++count;
        }
        synchronized long resetAt(long windowMs) { return windowStart + windowMs; }
        synchronized boolean expired(long now, long windowMs) { return now - windowStart >= windowMs; }
    }

    public RateLimitFilter(int loginMax, int authMax, int executeMax, int compareMax, int defaultMax, long windowMs) {
        this(loginMax, authMax, executeMax, compareMax, defaultMax, windowMs, new ObjectMapper().findAndRegisterModules());
    }

    RateLimitFilter(int loginMax, int authMax, int executeMax, int compareMax, int defaultMax,
                    long windowMs, ObjectMapper objectMapper) {
        if (loginMax < 1 || authMax < 1 || executeMax < 1 || compareMax < 1 || defaultMax < 1 || windowMs < 1) {
            throw new IllegalArgumentException("Rate limits and window duration must be positive");
        }
        this.loginMax = loginMax;
        this.authMax = authMax;
        this.executeMax = executeMax;
        this.compareMax = compareMax;
        this.defaultMax = defaultMax;
        this.windowMs = windowMs;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long now = System.currentTimeMillis();
        if ((++requestsSinceSweep & 255) == 0) sweepExpired(now);
        String path = request.getRequestURI();
        RateLimitConfig config = configFor(path);
        String remoteAddress = request.getRemoteAddr();
        String key = remoteAddress + ':' + request.getMethod() + ':' + routeGroup(path);
        Bucket bucket = bucketFor(key, now);
        int count = bucket.increment(now, config.windowMs());

        response.setHeader("X-RateLimit-Limit", String.valueOf(config.maxRequests()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, config.maxRequests() - count)));
        response.setHeader("X-RateLimit-Reset", String.valueOf(bucket.resetAt(config.windowMs()) / 1000));
        if (count > config.maxRequests()) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            objectMapper.writeValue(response.getOutputStream(), new ProblemResponse("about:blank", "Too Many Requests", 429,
                    "Rate limit exceeded. Try again later.", path, Instant.now(), MDC.get("correlationId"), Map.of()));
            return;
        }
        chain.doFilter(request, response);
    }

    private synchronized Bucket bucketFor(String key, long now) {
        Bucket existing = buckets.get(key);
        if (existing != null) return existing;
        if (buckets.size() >= MAX_BUCKETS) sweepExpired(now);
        // A single overflow key caps memory even during a high-cardinality attack.
        String effectiveKey = buckets.size() >= MAX_BUCKETS ? "__capacity__" : key;
        return buckets.computeIfAbsent(effectiveKey, ignored -> new Bucket(now));
    }

    private synchronized void sweepExpired(long now) {
        Iterator<Map.Entry<String, Bucket>> iterator = buckets.entrySet().iterator();
        while (iterator.hasNext()) {
            Map.Entry<String, Bucket> entry = iterator.next();
            if (entry.getValue().expired(now, windowMs)) buckets.remove(entry.getKey(), entry.getValue());
        }
    }

    private RateLimitConfig configFor(String path) {
        if (path.equals("/api/v1/auth/login")) return new RateLimitConfig(loginMax, windowMs);
        if (path.startsWith("/api/v1/auth/")) return new RateLimitConfig(authMax, windowMs);
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.endsWith("/execute")) return new RateLimitConfig(executeMax, windowMs);
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) return new RateLimitConfig(compareMax, windowMs);
        return new RateLimitConfig(defaultMax, windowMs);
    }

    private String routeGroup(String path) {
        if (path.equals("/api/v1/auth/login")) return "auth-login";
        if (path.startsWith("/api/v1/auth/")) return "auth";
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.endsWith("/execute")) return "run-execute";
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) return "comparison";
        if (path.startsWith("/api/v1/projects/")) return "project-api";
        return "api-other";
    }

    private record RateLimitConfig(int maxRequests, long windowMs) {}
}
