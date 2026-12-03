package com.klef.llmq.backend.security;

import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
@Order(1)
public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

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
            response.getWriter().write(new ObjectMapper().writeValueAsString(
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
            return new RateLimitConfig(5, 60_000); // 5 per minute for login
        }
        if (path.startsWith("/api/v1/auth/")) {
            return new RateLimitConfig(20, 60_000); // 20 per minute for auth
        }
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.contains("/execute")) {
            return new RateLimitConfig(10, 60_000); // 10 per minute for run execution
        }
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) {
            return new RateLimitConfig(30, 60_000); // 30 per minute for comparisons
        }
        return new RateLimitConfig(100, 60_000); // Default: 100 per minute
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