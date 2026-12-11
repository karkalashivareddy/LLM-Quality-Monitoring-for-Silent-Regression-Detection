package com.klef.llmq.backend.security;

import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final int loginMax;
    private final int authMax;
    private final int executeMax;
    private final int compareMax;
    private final int defaultMax;
    private final long windowMs;

    public RateLimitFilter(
            int loginMax,
            int authMax,
            int executeMax,
            int compareMax,
            int defaultMax,
            long windowMs) {
        this.loginMax = loginMax;
        this.authMax = authMax;
        this.executeMax = executeMax;
        this.compareMax = compareMax;
        this.defaultMax = defaultMax;
        this.windowMs = windowMs;
    }

    private static class Bucket {
        final AtomicInteger count = new AtomicInteger(0);
        long windowStart = System.currentTimeMillis();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String ip = getClientIp(request);
        String key = ip + ":" + path;

        // Different limits for different endpoints
        RateLimitConfig config = getConfig(path);

        Bucket bucket = buckets.computeIfAbsent(key, k -> new Bucket());
        long now = System.currentTimeMillis();

        // Reset window if expired
        if (now - bucket.windowStart > config.windowMs()) {
            bucket.count.set(0);
            bucket.windowStart = now;
        }

        int currentCount = bucket.count.incrementAndGet();

        // Add rate limit headers
        response.setHeader("X-RateLimit-Limit", String.valueOf(config.maxRequests()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, config.maxRequests() - currentCount)));
        response.setHeader("X-RateLimit-Reset", String.valueOf((bucket.windowStart + config.windowMs()) / 1000));

        if (currentCount > config.maxRequests()) {
            response.setStatus(429);
            response.setContentType("application/problem+json");
            ObjectMapper mapper = new ObjectMapper();
            mapper.findAndRegisterModules();
            response.getWriter().write(mapper.writeValueAsString(
                new ProblemResponse("about:blank", "Too Many Requests", 429,
                    "Rate limit exceeded. Try again later.", request.getRequestURI(),
                    Instant.now(), MDC.get("correlationId"), Map.of())
            ));
            return;
        }

        filterChain.doFilter(request, response);
    }

    private RateLimitConfig getConfig(String path) {
        if (path.startsWith("/api/v1/auth/login")) {
            return new RateLimitConfig(loginMax, windowMs); // login
        }
        if (path.startsWith("/api/v1/auth/")) {
            return new RateLimitConfig(authMax, windowMs); // auth
        }
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.contains("/execute")) {
            return new RateLimitConfig(executeMax, windowMs); // run execution
        }
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) {
            return new RateLimitConfig(compareMax, windowMs); // comparisons
        }
        return new RateLimitConfig(defaultMax, windowMs); // Default
    }

    private record RateLimitConfig(int maxRequests, long windowMs) {}

    private String getClientIp(HttpServletRequest request) {
        String xfHeader = request.getHeader("X-Forwarded-For");
        if (xfHeader != null && !xfHeader.isEmpty()) {
            return xfHeader.split(",")[0].trim();
        }
        String xrHeader = request.getHeader("X-Real-IP");
        if (xrHeader != null && !xrHeader.isEmpty()) {
            return xrHeader;
        }
        return request.getRemoteAddr();
    }
}
